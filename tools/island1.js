#!/usr/bin/env node
/* 🏝️ «Единый остров»: откуда пришли — туда и вернулись, выйти можно отовсюду (js/island.js: isleFrom, js/minigames.js: mgPark).
   Настоящие касания в headless Edge на 375×812. Сценарии:
     intro  — кнопка «На остров» на первом экране;
     places — лавка, почта, иглу (и комната), больница, цепочка иглу → больница, игра, пещера: координаты до и после, двойное нажатие на выход;
     fish   — ✕ на каждом шаге охоты, полный улов, лунка и счётчики;
     patient — обычный пациент: уйти посреди приплытия, лупы, лечения, объятия;
     shark, cloud, blot, bear — гости-пациенты: уходим с КАЖДОГО шага, возвращаемся на тот же, вылечиваем до конца — засчитан один раз;
     duo    — вдвоём: гость идёт следом или ждёт с подписью; игра из пещеры — обратно ко входу; дверь на острове.
   Запуск: node tools/island1.js [--only=places,fish] [--lang=en] [--verbose]   Снимки — tools/out/island1/
   --hosp — то же с прототипом «больница на острове» (?hosp=island): имеет смысл с --only=patient,shark,cloud,blot,bear,reload,duo */
const { ROOT, findPlaywright, serve, launch } = require('./lib');
const fs = require('fs'), path = require('path');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a && a.split('=')[1]; };
const ONLY = arg('only') ? arg('only').split(',') : null, LANG = arg('lang') || 'ru', VERB = process.argv.includes('--verbose'), HOSP = process.argv.includes('--hosp') ? '&hosp=island' : '';
const OUT = path.join(ROOT, 'tools/out/island1'); fs.mkdirSync(OUT, { recursive: true });

const SAVE = o => ({ version: 1, free: true, progress: 12, shifts: 6, shells: 300, who: { name: 'Сабрина', g: 'f', asked: true },
  pet: { name: 'Тюпа', f: true, coat: 'snow', stage: 3, xp: 400, played: true, finds: ['a'], needs: { food: 1, fun: 1, sleep: 1, wash: 1 } },
  story: { open: 8, fest: [], seen: [0, 1, 2, 3, 4, 5, 6, 7], sa: true }, storm: { st: 4 }, home: { v: true, rooms: { games: 2, ocean: 2 } },
  adv: { tips: ['ch1', 'isle', 'islfish'] }, coop: { wins: 3, resc: { wins: 3, lv: { bay: 1, fest: 1 } } }, pt: { blot: true, bear: true }, ...o });
const DUE = { shark: `save.dive.shark.tooth = 1`, cloud: `cfSave().cure = 1`, blot: `save.dive.gloom.st = 3; save.pt.blot = false`, bear: `save.pt.bear = false` };

const F = {
  async intro({ page, ok, shot, S }){
    await shot('1-intro');
    const box = await page.evaluate(() => { const p = document.querySelector('#intro .panel').getBoundingClientRect(), b = document.querySelector('#btnIntroIsle').getBoundingClientRect(); return { top: p.top, bot: p.bottom, h: b.height, vis: b.bottom <= innerHeight, main: ['#btnIntroIsle', '#btnStart', '#btnIntroPet'].filter(q => !$(q).hidden && !$(q).classList.contains('ghost')) }; });
    ok(box.top >= 0 && box.bot <= 812, `первый экран помещается (${box.top | 0}…${box.bot | 0} из 812)`);
    ok(box.h >= 48 && box.vis, `кнопка видна, высота ${box.h | 0}`);
    ok(box.main.length === 1 && box.main[0] === '#btnIntroIsle', 'главная кнопка одна');
    await S.dbl('#btnIntroIsle');
    ok(await S.isle(5000), 'одно касание — и на острове');
    await page.waitForTimeout(1200); await shot('2-isle-first');
    ok(await page.evaluate(() => !!ISL && !busyOff()), 'двойное нажатие ничего не сломало');
  },
  async places({ page, ok, shot, S }){
    await S.start();
    const back = async (name, p0, sh) => { const got = await S.isle(12000); await page.waitForTimeout(500); const p = await S.pos(), d = p ? Math.hypot(p.x - p0.x, p.z - p0.z) : 99; ok(got && d < 1.2, `${name}: на то же место (сдвиг ${d.toFixed(2)} м)`); if(sh){ await page.waitForTimeout(700); await shot(sh); } await page.waitForTimeout(500); ok(await page.evaluate(() => !!ISL), `${name}: двойное нажатие не увело с острова`); };
    for(const k of ['shop', 'mail']){
      const p = await S.go(k);
      await page.waitForFunction(q => !$(q).hidden, '#' + k, { timeout: 5000 }).catch(() => {});
      ok(await page.evaluate(q => !$('#' + q).hidden && !!ISL, k), `${k}: окно открылось поверх острова`);
      if(k === 'shop'){   // купили шарик — сразу надет
        await page.evaluate(() => { shopTab = 'gear'; renderShop(); }); await S.tap('.shop-grid .item'); await S.tap('#btnBuy'); await page.waitForTimeout(300);
        await S.dbl('#btnShopClose');
        ok(await page.evaluate(() => GEAR.some(owns)), 'лавка: покупка прошла');
      } else { await page.waitForTimeout(400); const b = await page.evaluate(() => ['#btnBoxClose', '#envLater'].find(q => $(q) && $(q).getClientRects().length)); if(b) await S.dbl(b); else await page.evaluate(() => mailClose()); }
      await back(k, p, k === 'shop' && '3-isle-after-shop');
      ok(await page.evaluate(() => { const x = ISL.R.pos.x; return !ISL.over && x === x; }), `${k}: снова можно гулять`);
    }
    { const p = await S.go('home'); await S.until(() => homeMode && !busy, 9000); ok(await page.evaluate(() => homeMode), 'иглу: внутри'); await page.waitForTimeout(700); await S.dbl('#btnHome'); await back('иглу', p, '4-isle-after-home'); }
    { const p = await S.go('home'); await S.until(() => homeMode && !busy, 9000); await page.evaluate(() => { rmGo('games'); }); await page.waitForTimeout(2500); await S.until(() => !busy); await page.evaluate(() => { if(homeRoom !== 'games') throw new Error('не в Игровой'); homeLeave(); }); await back('иглу → Игровая', p); }
    { const p = await S.go('hosp'); await S.until(() => !petMode, 6000); ok(await page.evaluate(() => $('#petIc').textContent === '🏝️'), 'больница: кнопка показывает 🏝️'); await page.waitForTimeout(900); await S.dbl('#btnPet'); await back('больница', p); }
    { const p = await S.go('home'); await S.until(() => homeMode && !busy, 9000); await page.waitForTimeout(700); await S.tap('#btnPet'); await S.until(() => !petMode, 6000); await page.waitForTimeout(1200); await S.dbl('#btnPet'); await back('иглу → больница', p); }
    { const p = await S.go('slide'); await page.waitForSelector('#btnRunHome', { timeout: 9000 }).catch(() => {}); await page.waitForTimeout(3000); await page.evaluate(() => { const b = $('#btnRunHome') || document.querySelector('.mg-panel .ghost, .mg-panel [data-k="no"]'); b.click(); }); await page.waitForTimeout(1500); await page.evaluate(() => { const b = !ISL && document.querySelector('.mg-panel .ghost'); if(b) b.click(); }); await back('горка', p); }
    // 🎲 Игротека — из иглу
    { const p = await S.go('home'); await S.until(() => homeMode && !busy, 9000); await page.evaluate(() => { rmGo('games'); }); await page.waitForTimeout(2500); await S.until(() => !busy);
      const opened = await page.evaluate(() => { if(typeof bgGo !== 'function') return false; bgGo(); return true; }); await page.waitForTimeout(1500);
      await page.evaluate(() => { const b = $('#btnRunHome') || [...document.querySelectorAll('.mg-panel .ghost, .mg-panel [data-k="no"], .mg-panel [data-k=""]')].pop(); if(b) b.click(); }); await page.waitForTimeout(1500);
      await S.until(() => !busy && mgRoot.hidden, 6000); await page.evaluate(() => { if(homeMode) homeLeave(); }); await back('Игротека' + (opened ? '' : ' (не открылась)'), p); }
    // пещера
    await page.evaluate(() => { cvEnter(); }); await page.waitForTimeout(1000); await shot('5-cave');
    ok(await page.evaluate(() => !!ISL.cave && $('#btnRunHome').textContent === '🏝️'), 'пещера: в углу 🏝️');
    await S.dbl('#btnRunHome'); await page.waitForTimeout(900);
    ok(await page.evaluate(() => !!ISL && !ISL.cave && Math.hypot(ISL.R.pos.x - CV_OUT.x, ISL.R.pos.z - CV_OUT.z) < 1.2), 'пещера: 🏝️ — на остров ко входу'); await page.waitForTimeout(500); await shot('6-isle-after-cave');
    // 🏠 на острове — в уголок и остаёмся там; дальше всё как раньше
    await S.dbl('#btnRunHome'); await page.waitForTimeout(3500);
    ok(await page.evaluate(() => !ISL && petMode && !homeMode && !isleFrom), '🏠 на острове — в уголок малыша, и остаёмся там');
    await S.until(() => !busy, 9000); await page.evaluate(() => { homeEnter(); }); await S.until(() => homeMode && !busy, 9000); await page.evaluate(() => homeLeave()); await page.waitForTimeout(1500);
    ok(await page.evaluate(() => !ISL && petMode && !homeMode), 'зашли в иглу не с острова — выходим в уголок');
    await page.evaluate(() => goPet(false)); await page.waitForTimeout(1200); ok(await page.evaluate(() => $('#petIc').textContent === '🦭'), 'в больницу не с острова — кнопка прежняя');
    await page.evaluate(() => goPet(true)); await page.waitForTimeout(1500); ok(await page.evaluate(() => !ISL && petMode), '…и ведёт в уголок ' + await page.evaluate(() => JSON.stringify({ petMode, isl: !!ISL, busy, mg: !mgRoot.hidden, S: S && S.stage, over: [...document.querySelectorAll('.overlay')].filter(o => !o.hidden).map(o => o.id), tk: tkOn, toast: $('#toast').textContent })));
  },
  async fish({ page, ok, shot, S }){
    await S.start();
    const at = await page.evaluate(() => { const o = islRoot.userData.fish.find(f => f.F.k === 'dock'); ISL.R.pos.copy(o.pos); return { x: o.pos.x, z: o.pos.z }; });
    const st = () => page.evaluate(() => ({ n: save.sea.n, got: save.sea.got.length, d: save.sea.d && save.sea.d.n || 0, fish: save.fish, t: (ISL.fishT || {}).dock || 0, ticks: mgTicks.size, nodes: mgStage.children.length }));
    await page.waitForTimeout(900); const s0 = await st();
    const cast = async () => { await S.tap('.isl-go button'); await page.waitForSelector('.hunt', { timeout: 6000 }); };
    const drive = { dive: async () => {}, dark: async () => { await S.tap('.hunt-btns button'); await page.waitForTimeout(800); },
      chase: async () => { await drive.dark(); const b = await S.box('.hunt-btns button'); await page.mouse.move(b.x, b.y); await page.mouse.down(); await page.waitForFunction(() => document.querySelector('.hunt-lr'), null, { timeout: 9000 }); await page.mouse.up(); } };
    for(const step of ['dive', 'dark', 'chase']){
      await cast(); await drive[step](); await page.waitForTimeout(250);
      if(step === 'dark') await shot('7-fishing-exit');
      ok(await page.evaluate(() => $('#btnRunHome').textContent === '✕' && $('#btnRunHome').getAttribute('aria-label').length > 3), `рыбалка (${step}): в углу ✕`);
      await S.dbl('#btnRunHome');
      const done = await S.until(() => ISL && !ISL.fishing, 5000); await page.waitForTimeout(900);
      const p = await S.pos(), s1 = await st();
      ok(done && p && Math.hypot(p.x - at.x, p.z - at.z) < 1, `рыбалка (${step}): гуляем на том же месте`);
      ok(JSON.stringify(s1) === JSON.stringify(s0), `рыбалка (${step}): ничего не испорчено ${JSON.stringify(s1) === JSON.stringify(s0) ? '' : JSON.stringify([s0, s1])}`);
      ok(await page.evaluate(() => ISL.s.root.visible && ISL.homeB.textContent === '🏠' && !mgRoot.hidden), `рыбалка (${step}): малыш и кнопки на месте`);
    }
    await cast(); await require('./huntbot')(page);
    await page.waitForSelector('#seaOk', { timeout: 6000 }).catch(() => {});
    await S.tap('#btnRunHome');   // ✕ после «Хап!»: улов не теряется
    await S.until(() => ISL && !ISL.fishing, 9000); const s2 = await st();
    ok(s2.n === s0.n + 1 && s2.d === s0.d + 1 && s2.ticks === s0.ticks, `поймали и нажали ✕ — улов засчитан один раз (${JSON.stringify(s2)})`);
    await page.waitForTimeout(900); await page.evaluate(() => { ISL.R.key.set(0, 0, -1); }); await page.waitForTimeout(600); await page.evaluate(() => ISL.R.key.set(0, 0, 0));
    const p = await S.pos(); ok(Math.hypot(p.x - at.x, p.z - at.z) > 0.5, 'после рыбалки малыш ходит');
  },
  async patient({ page, ok, S }){
    await S.start(); await S.go('hosp'); await S.until(() => !petMode && busy, 6000);
    const seen = new Set(), n0 = await page.evaluate(() => save.progress);
    const trip = async tag => {
      const a = await page.evaluate(() => ({ st: S && S.stage, done: S ? [...S.done].length : 0, open: !mgRoot.hidden, busy, hint: mgHintEl.textContent }));
      await S.tap('#btnPet'); const there = await S.isle(4000); await page.waitForTimeout(700);
      const mid = await page.evaluate(() => ({ st: S && S.stage, held: tweens.some(t => t.at === 'hosp') }));
      await S.go('hosp'); await S.until(() => !petMode, 5000);  await page.waitForTimeout(200);
      const b = await page.evaluate(() => ({ st: S && S.stage, done: S ? [...S.done].length : 0, open: !mgRoot.hidden, busy, hint: mgHintEl.textContent }));
      if(HOSP && a.st === 'arriving') return ok(there && !mid.held && mid.st === a.st && await S.until(() => S && S.stage === 'diagnose' && S.seal.root.position.length() < 0.3, 3000), `пациент, ${tag}: пока гуляли — доплыл и ждёт`);
      ok(there && !mid.held && mid.st === a.st && JSON.stringify(a) === JSON.stringify(b), `пациент, ${tag}: ушла и вернулась на тот же миг${JSON.stringify(a) === JSON.stringify(b) ? '' : ' ' + JSON.stringify([a, b])}`);
    };
    await page.waitForTimeout(500); await trip('приплывает');
    await S.until(() => S && S.stage === 'diagnose' && !mgRoot.hidden, 15000); await page.waitForTimeout(500); await trip('лупа');
    // второй пациент: осмотр пропускаем (подменяем лупу) — лечение, объятие, танец, «здоров»
    await page.evaluate(() => { mgLupa = async (s, ail, on) => { ail.forEach(on); }; mgClose(); mgCleanup = []; scene.remove(S.seal.root); setBusy(false); spawnPatient(); });
    await S.until(() => S && S.stage === 'treat' && !busy, 15000); await page.waitForTimeout(400);
    const k = await page.evaluate(() => ['bandage', 'thermo', 'scarf', 'fish', 'medicine'].find(k => S.needs.includes(k)));
    await S.tap('#tool-' + k); await S.until(() => !mgRoot.hidden); await page.waitForTimeout(700); await trip('лечение: ' + k);
    await page.evaluate(() => { mgClose(); mgCleanup = []; tweens.length = 0; setBusy(false); unfocusCam(); S.done = new Set(S.needs); S.stage = 'hug'; renderCard(); $('#tools').hidden = true; hug(); });
    await page.waitForTimeout(700); await trip('объятие');
    const r = await S.box('.hug-ring'); await page.mouse.move(r.x + 20, r.y); await page.mouse.down();
    for(let a = 0; a < 80 && await page.evaluate(() => S.stage === 'hug'); a++){ await page.mouse.move(r.x + Math.cos(a*0.5)*30, r.y + Math.sin(a*0.5)*30); await page.waitForTimeout(50); } await page.mouse.up();
    await page.waitForTimeout(300); await trip('радуется');
    ok(await S.until(() => !!document.querySelector('.blanket-pull'), 15000), 'пора укрывать'); await page.waitForTimeout(400); await trip('одеяло');
    const bl = await S.box('.blanket-pull'); await page.mouse.move(bl.x, bl.y); await page.mouse.down(); await page.mouse.move(bl.x, bl.y - 420, { steps: 12 }); await page.waitForTimeout(100); await page.mouse.up();
    await S.until(() => !$('#cured').hidden, 20000);
    const c = await page.evaluate(() => [save.progress, shift.n, $('#curedImg').src.length > 500]); ok(c[0] === n0 + 1 && c[1] === 1 && c[2], `вылечен, засчитан один раз (${c})`);
    await S.tap('#btnNext'); await S.until(() => busy); await page.waitForTimeout(400); await trip('уплывает'); void seen;
  },
  // перезагрузили страницу, пока гость ждал в больнице: придёт заново, ничего не засчитано
  async reload({ page, ok, S }){
    for(const who of Object.keys(DUE)){
      if(await page.evaluate(() => !$('#intro').hidden)) await S.start();
      await page.evaluate(DUE[who] + '; persist()'); const n = await page.evaluate(() => save.progress);
      await S.go('hosp'); await S.until(() => !!guestP, 9000); await page.waitForTimeout(3500); await S.tap('#btnPet'); await S.isle(4000);
      await page.reload(); await page.waitForFunction(() => typeof $ === 'function' && !$('#intro').hidden); await page.waitForTimeout(900);
      await S.start(); await S.go('hosp'); const g = await S.until(() => !!guestP, 9000); ok(g && await page.evaluate(() => save.progress) === n, `${who}: после перезагрузки гость пришёл заново`);
      await page.evaluate(() => { save.dive.shark.tooth = 2; cfSave().cure = 2; save.pt.blot = save.pt.bear = true; persist(); }); await page.reload(); await page.waitForFunction(() => typeof $ === 'function' && !$('#intro').hidden); await page.waitForTimeout(600);
    }
  },
  // папа стучится в «дверь», пока хозяйка гуляет по острову
  async door({ page, ok, S }){
    await S.start();
    await page.evaluate(() => { netWire = c => { net.conn = c; }; coHello = async () => { await wait(0.5); return { name: 'Папа', coat: 'sky', stage: 2, want: 'visitor' }; };
      const c = { open: true, send(){}, on(){}, close(){} }; DR.peer = { destroyed: false, destroy(){}, on(){} }; doorLetIn({ c, name: 'Папа', gid: 'x' }); });
    await page.waitForTimeout(1500); const x0 = await page.evaluate(() => ISL.R.pos.x); await page.evaluate(() => ISL.R.key.set(1, 0, 0)); await page.waitForTimeout(700);
    ok(await page.evaluate(x => !!V && !!ISL && !mgRoot.hidden && ISL.R.pos.x > x + 1, x0), 'папа вошёл по «двери» — остров живой, малыш ходит');
  },
  async duo({ page, ok, shot, S, mk }){
    const guest = await mk(SAVE({ who: { name: 'Папа', g: 'm', asked: true }, pet: { name: 'Пух', f: false, coat: 'sky', stage: 2, played: true, finds: [] } }), 'guest');
    for(const p of [page, guest]) await p.evaluate(() => { $('#btnIntroPet').click(); });
    await page.waitForTimeout(1500);
    const wire = async (from, to, h) => { await from.exposeFunction('__relay', s => to.evaluate(m => { const f = net.on[m.t]; if(f) f(m); }, JSON.parse(s)).catch(() => {}));
      await from.evaluate(h => { net.conn = { open: true, send: m => window.__relay(JSON.stringify(m)) }; net.peer = { destroyed: false, disconnected: false, destroy(){}, reconnect(){} }; net.host = h; }, h); };
    await wire(page, guest, true); await wire(guest, page, false);
    await page.evaluate(() => { visitHost({ name: 'Пух', coat: 'sky', stage: 2, f: false, want: 'visitor' }); });
    await guest.evaluate(() => { visitGuest({ name: 'Тюпа', coat: 'pink', stage: 3, f: true, want: 'visit' }); });
    await page.waitForTimeout(4000); await page.evaluate(() => { funPre = 'isle'; petDo('fun'); });
    const G = (fn, t = 15000) => guest.waitForFunction(fn, null, { timeout: t }).then(() => true).catch(() => false);
    ok(await G(() => !!(ISL && ISL.guest)), 'гость пришёл на остров');
    await page.waitForTimeout(1500); await S.go('shop'); await page.waitForTimeout(1200);
    ok(await guest.evaluate(() => ISL && ISL.duo.waitK === 'shop'), 'хозяйка в лавке: гость ждёт рядом 🛍️'); await shot('8-guest-waits-shop', guest);
    await S.tap('#btnShopClose'); await page.waitForTimeout(900);
    ok(await guest.evaluate(() => ISL && ISL.duo.waitK === ''), 'лавку закрыли — гуляем дальше');
    const p1 = await S.go('hosp');
    ok(await G(() => !ISL && V && V.view && /больниц|hospital/i.test(mgHintEl.textContent)), 'хозяйка в больнице: гость на льдине с подписью'); await guest.waitForTimeout(2600); await shot('9-guest-waits-hospital', guest);
    ok(await guest.evaluate(() => /больниц|hospital/i.test(mgHintEl.textContent)), 'подпись не пропала');
    await page.waitForTimeout(800); await S.tap('#btnPet'); ok(await S.isle(6000), 'хозяйка вернулась на остров'); { const p = await S.pos(); ok(HOSP || Math.hypot(p.x - p1.x, p.z - p1.z) < 1.2, 'на то же место'); }
    ok(await G(() => !!(ISL && ISL.guest)), 'гость — за ней');
    await page.waitForTimeout(1200); await S.go('home'); ok(await G(() => V && V.inH), 'гость зашёл в иглу следом'); await S.until(() => homeMode && !busy, 9000); await page.waitForTimeout(700);
    await S.tap('#btnHome'); ok(await S.isle(6000) && await G(() => !!(ISL && ISL.guest)), 'из иглу — вместе на остров');
    await page.waitForTimeout(1200); await page.evaluate(() => { cvEnter(); }); await page.waitForTimeout(1500);
    ok(await guest.evaluate(() => ISL && ISL.duo.waitK === 'cave'), 'хозяйка в пещере: гостю показали вход');
    // игра вдвоём, начатая из пещеры
    await page.evaluate(() => { vsStart('fight'); }); await guest.evaluate(() => { vsStart('fight'); }); await page.waitForTimeout(6000);
    ok(await page.evaluate(() => V && V.game === 'fight' && !ISL), 'из пещеры — в игру вдвоём');
    for(let i = 0; i < 8; i++){ for(const p of [page, guest]) await p.evaluate(() => { if(!V || !V.game) return; const b = $('#btnRunHome') || [...document.querySelectorAll('.mg-panel .ghost, .mg-panel .btn')].pop(); if(b) b.click(); }); await page.waitForTimeout(1500); }
    ok(await S.isle(15000), 'после игры хозяйка на острове'); { const p = await S.pos(); ok(p && await page.evaluate(() => !ISL.cave && Math.hypot(ISL.R.pos.x - CV_OUT.x, ISL.R.pos.z - CV_OUT.z) < 1.5), `…у входа в пещеру ${JSON.stringify(p)}`); }
    ok(await G(() => !!(ISL && ISL.guest)), '…и гость с ней'); ok(await page.evaluate(() => !!V) && await guest.evaluate(() => !!V), 'визит не закрывался');
    // зовут играть посреди рыбалки
    await page.waitForTimeout(800); await page.evaluate(() => { const o = islRoot.userData.fish.find(f => f.F.k === 'shore'); ISL.R.pos.copy(o.pos); islFish(o); }); await page.waitForTimeout(1800);
    await page.evaluate(() => { vsStart('build'); }); const bd = await S.until(() => BD, 12000); ok(bd && await page.evaluate(() => petSeal.root.visible && !!V), 'с рыбалки — на площадку, малыш цел');
  }
};
// гости-пациенты: один сценарий на всех
for(const who of Object.keys(DUE)) F[who] = async ({ page, ok, shot, S }) => {
  await S.start(); await page.evaluate(DUE[who]);
  const cnt = () => page.evaluate(() => [save.progress, save.album.length, shift ? shift.n : 0]);
  await S.go('hosp'); await S.until(() => !petMode && !!guestP, 9000);
  ok(await page.evaluate(() => !!guestP), 'гость пришёл');
  const c0 = await cnt(), seen = new Set(); let trips = 0, bad = 0;
  const snap = () => page.evaluate(() => ({ h: mgHintEl.textContent, n: mgStage.querySelectorAll('*').length, open: !mgRoot.hidden, busy, p: mgCleanup.filter(f => f.on).length }));
  const trip = async tag => {
    trips++; const a = await snap();
    if(trips === 3) await shot(`g-${who}-exit`);
    await S.dbl('#btnPet'); const there = await S.isle(5000); await page.waitForTimeout(200);
    const h0 = await page.evaluate(() => ({ cam: runCam.on, off: camOffWant.toArray().join(), busy }));
    await page.mouse.click(190, 700); await page.waitForTimeout(1100);
    const h1 = await page.evaluate(() => ({ cam: runCam.on, off: camOffWant.toArray().join(), busy })), clean = await page.evaluate(() => !!ISL && !mgRoot.hidden && !tweens.some(t => t.at === 'hosp') && $('#toast').hidden | 0);
    await S.go('hosp'); await S.until(() => !petMode, 6000); const b = await snap();
    const good = there && JSON.stringify(h0) === JSON.stringify(h1) && clean !== false && a.h === b.h && a.open === b.open && a.busy === b.busy && a.p === b.p && Math.abs(a.n - b.n) <= 4;
    if(!good) bad++; ok(good, `${tag}: ушла и вернулась на тот же шаг${good ? '' : ' ' + JSON.stringify([there, h0, h1, clean, a, b])}`);
  };
  await page.waitForTimeout(700); await trip('приходит');
  const center = q => page.evaluate(q => { const e = [...document.querySelectorAll('#mgStage ' + q)].filter(x => x.getClientRects().length).pop(); if(!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width/2, y: r.y + r.height/2 }; }, q);
  const alive = () => page.evaluate(() => !!guestP);
  const t0 = Date.now(); let i = 0;
  while(await alive() && Date.now() - t0 < 100000){
    const h = await page.evaluate(() => mgHintEl.textContent), key = h.replace(/[●○]/g, '').trim() || (await center('.st-cured') ? 'карточка' : '');
    const inter = await page.evaluate(() => !!document.querySelector('#mgStage .target, #mgStage .circle-hint, #mgStage .cf-mug, #mgStage .st-brush, #mgStage .st-cured'));
    if(key && inter && !seen.has(key) && !/^[🪥🤧]$/u.test(key)){ seen.add(key); await page.waitForTimeout(250); if(await page.evaluate(() => !document.querySelector('.away'))) await trip(key.slice(0, 34)); }
    i++;
    const card = await center('.st-cured .btn'), ring = await center('.circle-hint'), mug = await center('.cf-mug'), brush = await center('.st-brush'), tgt = await center('.target');
    if(card){ await page.mouse.click(card.x, card.y); await page.waitForTimeout(500); }
    else if(ring){ await page.mouse.move(ring.x + 45, ring.y); await page.mouse.down(); for(let a = 0; a < 40; a++){ await page.mouse.move(ring.x + Math.cos(a*0.5)*45, ring.y + Math.sin(a*0.5)*45); await page.waitForTimeout(35); if(a % 10 === 9 && !await center('.circle-hint')) break; } await page.mouse.up(); }
    else if(mug){ await page.mouse.move(mug.x, mug.y); await page.mouse.down(); const c = tgt || { x: 187, y: 330 }; for(let a = 0; a < 30; a++){ await page.mouse.move(c.x + Math.sin(a)*12, c.y + 30 + (tgt ? 0 : Math.cos(a*0.7)*60), { steps: 2 }); await page.waitForTimeout(60); if(!await center('.cf-mug')) break; } await page.mouse.up(); }
    else if(brush){ await page.mouse.move(brush.x, brush.y); await page.mouse.down(); for(let a = 0; a < 24; a++){ await page.mouse.move(brush.x + (a % 2 ? 60 : -60), brush.y, { steps: 4 }); if(a % 4 === 3 && !await center('.st-brush')) break; } await page.mouse.up(); }
    else if(tgt){ await page.mouse.move(tgt.x, tgt.y); await page.mouse.down(); if(/👇/.test(h)) await page.mouse.move(tgt.x, tgt.y + 260, { steps: 12 }); await page.mouse.up(); }
    else if(/🔎/.test(h)) await page.mouse.click(150 + (i*31) % 80, 400 + (i*17) % 40);
    await page.waitForTimeout(150);
  }
  ok(!await alive(), `вылечен до конца (${seen.size} шагов, уходили ${trips} раз)`); await page.waitForTimeout(500);
  const c1 = await cnt(); ok(c1[0] === c0[0] + 1 && c1[1] === c0[1] + 1 && c1[2] === c0[2] + 1, `засчитан один раз (${c0} → ${c1})`);
  ok(!await page.evaluate(w => ({ shark: sharkDue, cloud: cloudDue, blot: blotDue, bear: bearDue })[w](), who), 'второй раз не придёт'); void bad;
};

(async () => {
  const pw = findPlaywright(), { srv, port } = await serve(), browser = await launch(pw); let failed = 0;
  for(const name of Object.keys(F).filter(n => !ONLY || ONLY.includes(n))){
    const res = [], ok = (c, m) => { res.push([!!c, m]); if(VERB || !c) console.log(`    ${c ? '·' : '✗'} ${m}`); }, ctxs = [];
    const mk = async (save, tag) => {
      const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, hasTouch: true }); ctxs.push(ctx);
      await ctx.addInitScript(([s, l]) => { try{ if(!localStorage.getItem('sh.save')){ localStorage.setItem('sh.save', JSON.stringify(s)); localStorage.setItem('sh.lang', l); } }catch(e){} }, [save, LANG]);
      const page = await ctx.newPage(); page.on('pageerror', e => ok(false, `${tag}: ошибка на странице: ${e.stack.split('\n').slice(0, 3).join(' | ')}`));
      await page.goto(`http://127.0.0.1:${port}/?test=1${HOSP}`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => typeof $ === 'function' && !$('#intro').hidden, null, { timeout: 30000 }); await page.waitForTimeout(900);
      await page.evaluate(() => { btCheck = () => false; window.busyOff = () => !mgRoot || mgRoot.hidden; }).catch(() => {});
      return page;
    };
    try{
      const page = await mk(SAVE(), name);
      const S = {
        box: q => page.evaluate(q => { const e = [...document.querySelectorAll(q)].find(x => x.getClientRects().length); if(!e) return null; const r = e.getBoundingClientRect(), x = r.x + r.width/2, y = r.y + r.height/2, t = document.elementFromPoint(x, y); return { x, y, free: !!t && (t === e || e.contains(t)), by: t && (t.id || t.className) }; }, q),
        async tap(q, n = 1){ await page.waitForSelector(q, { state: 'visible', timeout: 6000 }); const b = await S.box(q); if(!b.free) ok(false, `кнопка ${q} закрыта: ${b.by}`); await page.mouse.click(b.x, b.y, { clickCount: 1 }); for(let i = 1; i < n; i++){ await page.waitForTimeout(90); await page.mouse.click(b.x, b.y); } },
        dbl: q => S.tap(q, 2),
        until: (fn, t = 8000) => page.waitForFunction(fn, null, { timeout: t }).then(() => true).catch(() => false),
        isle: t => S.until(() => typeof ISL !== 'undefined' && !!ISL, t),
        pos: () => page.evaluate(() => ISL && { x: ISL.R.pos.x, z: ISL.R.pos.z }),
        start: async () => { await page.evaluate(() => { $('#btnIntroIsle').click(); }); await S.isle(6000); await page.waitForTimeout(1000); },
        // встать у знака (чуть сбоку) и нажать «Идём ▶»
        async go(k){ const p = await page.evaluate(k => { const o = islRoot.userData.pl[k], P = ISL.R.pos; P.set(o.pos.x + 0.6, 0, o.pos.z + 0.5); P.y = islGround(P.x, P.z); ISL.R.vel.set(0, 0, 0); ISL.R.goal = ISL.R.tgt = null; ISL.near = null; return { x: P.x, z: P.z }; }, k);
          await page.waitForFunction(k => ISL && ISL.near && ISL.near.k === k && !ISL.go.hidden, k, { timeout: 5000 }); await page.waitForTimeout(150); const q = await S.pos(); await S.tap('.isl-go button'); return q || p; }
      };
      const shot = (n, p = page) => p.screenshot({ path: path.join(OUT, n + (LANG === 'ru' ? '' : '-' + LANG) + '.png') });
      await F[name]({ page, ok, shot, S, mk });
    }catch(e){ ok(false, 'сценарий упал: ' + e.stack.split('\n').slice(0, 3).join(' | ')); }
    const bad = res.filter(r => !r[0]).length; failed += bad; console.log(`${bad ? '✗' : '✓'} ${name} (${res.length - bad}/${res.length})`);
    for(const c of ctxs) await c.close();
  }
  await browser.close(); srv.close(); console.log(failed ? `\nне сошлось проверок: ${failed}` : '\nВсё сошлось ✓'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
