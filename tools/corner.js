#!/usr/bin/env node
/* 🏠 «Уголок малыша на острове» (AUDIT.md, заход 2): домик, миска и лунка стоят на берегу острова, уход — прямо там.
   Настоящие касания в headless-браузере. Сценарии:
     place — уголок на суше, вода рядом, остров вокруг виден, подписи прогулки спрятаны, кнопки не меньше 48 и не перекрыты;
     care  — покормить (и ✕ у лунки), погладить, искупать, уложить, нарядить, мяч: всё открывается на месте;
     go    — «🐾 Гулять»: без вспышки, с того же места; «Домой» рядом и издалека; короткая прогулка не даёт 💗; домик; больница и обратно;
     walk  — «Прогулка» по льдинкам: с северного берега и обратно в уголок;
     ping  — Пинг переезжает, живёт за домиком, на прогулке виден рядом;
     old   — старое сохранение и новичок: ничего не потеряно, малыш приплывает на берег;
     duo   — гость выходит из моря в уголок, подсказки не закрывают 💗 — в уголке и на острове.
   Запуск: node tools/corner.js [--only=go,duo] [--verbose]   Снимки — tools/out/corner/check-*.png */
const { ROOT, findPlaywright, serve, launch } = require('./lib');
const fs = require('fs'), path = require('path');
const o1 = process.argv.find(x => x.startsWith('--only=')), ONLY = o1 && o1.slice(7).split(','), VERB = process.argv.includes('--verbose');
const OUT = path.join(ROOT, 'tools/out/corner'); fs.mkdirSync(OUT, { recursive: true });
const PET = { name: 'Тюпа', f: true, coat: 'mint', stage: 1, xp: 70, played: true, finds: ['a'], needs: { food: 0.4, fun: 0.4, sleep: 0.4, bath: 0.4 } };
const SAVE = (o = {}) => ({ version: 1, free: true, progress: 12, shifts: 6, shells: 300, who: { name: 'Сабрина', g: 'f', asked: true }, pet: { ...PET, t: Date.now(), seen: Date.now() },
  owned: ['bow'], story: { open: 8, fest: [], seen: [0, 1, 2, 3, 4, 5, 6, 7], sa: true }, storm: { st: 4 }, home: { v: true, rooms: { games: 2, ocean: 2 } },
  adv: { tips: ['ch1', 'isle', 'islfish', 'sling'], best: { bay2: 100 } }, coop: { wins: 3, resc: { wins: 3, lv: { bay: 1 } } }, pt: { bear: true, blot: true }, hol: ['newyear-2026'],
  nb: { ping: { in: true, xp: 1, q: { d: '', id: '', ok: false, got: false } } }, ...o });

const F = {
  async place({ page, ok, S, shot }){
    await S.corner();
    const r = await page.evaluate(() => { const x = PET_ISL[0], z = PET_ISL[1], H = PET_HOLE.clone().sub(ISL_POS);
      return { mid: islTerrain(x, z), house: islTerrain(x + PET_HOUSE[0], z + PET_HOUSE[1]), hole: islTerrain(H.x, H.z), south: islTerrain(x, z + 5), cove: islTerrain(x + 7, z + 1), ping: islTerrain(NB_ISL[0], NB_ISL[1]),
        vis: islRoot.visible, fog: scene.fog.far, lbl: Object.values(islRoot.userData.pl).some(o => o.lbl.visible || o.ring.visible), npc: islRoot.userData.npc.some(o => o.tip.visible), pup: petSeal.root.position.distanceTo(PET_SPOT) }; });
    ok(['mid', 'house', 'hole', 'ping'].every(k => Math.abs(r[k] - 0.25) < 0.03), `домик, миска, лунка и Пинг на ровной суше (${JSON.stringify(r)})`);
    ok(r.south < -0.3 && r.cove < -0.3, 'море рядом: спереди и справа'); ok(r.vis && r.fog > 100, 'остров вокруг виден'); ok(!r.lbl && !r.npc, 'подписи прогулки спрятаны'); ok(r.pup < 0.1, 'малыш на своём месте');
    for(const [w, h] of [[360, 640], [1280, 800], [800, 1280]]){
      await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(500); await S.quiet();
      for(const q of ['#btnGoIsle', '#visitBtn', '#btnPet', '#btnHome', ...[0, 1, 2, 3, 4].map(i => `#petBar button:nth-child(${i + 1})`)]){ const b = await S.box(q); ok(b && b.free && b.h >= 44, `${w}×${h}: ${q} видна и свободна${b ? ` (${b.h | 0}px${b.free ? '' : ', закрыта: ' + b.by})` : ''}`); }
      const g = await S.box('#btnGoIsle'); ok(g && g.h >= 48, `${w}×${h}: «Гулять» не меньше 48px`);
    }
  },
  async care({ page, ok, S, shot }){
    await S.corner(); const cam = () => page.evaluate(() => camOff.distanceTo(PET_POS));
    // лунка: ✕ на каждом шаге ничего не тратит
    const st = () => page.evaluate(() => JSON.stringify([save.fish, save.sea.n, save.sea.got.length, save.pet.xp, mgTicks.size, Math.round(save.pet.needs.food*50)]));
    const a = await st(); await S.tap('#petBar button:nth-child(1)'); await page.waitForSelector('.hunt', { timeout: 8000 }); await page.waitForTimeout(300); await shot('fish-exit');
    ok(await page.evaluate(() => $('#btnRunHome').textContent === '✕'), 'своя лунка: в углу ✕'); await S.tap('#btnRunHome');
    ok(await S.until(() => !busy && mgRoot.hidden && !$('#btnRunHome')), 'своя лунка: ✕ — и снова в уголке'); await page.waitForTimeout(600);
    ok(await st() === a, `своя лунка: ничего не потрачено (${a} → ${await st()})`); ok(await page.evaluate(() => petSeal.root.visible && petSeal.root.position.distanceTo(PET_SPOT) < 0.2), 'малыш вынырнул на своё место');
    // поймала и накормила
    await S.quiet(); await S.tap('#petBar button:nth-child(1)'); await page.waitForSelector('.hunt', { timeout: 8000 }); await require('./huntbot')(page); await page.waitForTimeout(1500);
    for(let i = 0; i < 12 && await page.evaluate(() => busy); i++){
      if(await page.evaluate(() => !!$('#seaOk'))) await page.evaluate(() => $('#seaOk').click());
      const f = await S.box('.fish-drag'), m = await page.evaluate(() => toScreen(worldOf(petSeal, petSeal.mouthLocal)));
      if(f){ await page.mouse.move(f.x, f.y); await page.mouse.down(); await page.mouse.move(m.x, m.y, { steps: 6 }); await page.mouse.up(); } await page.waitForTimeout(900);
    }
    ok(await S.until(() => !busy, 6000) && await page.evaluate(() => save.pet.needs.food > 0.95), 'покормили');
    // погладить
    await page.waitForTimeout(400); const x0 = await page.evaluate(() => save.pet.xp), h = await page.evaluate(() => { save.pet.pat = { d: '', n: 0 }; petLetterTap = () => false; return toScreen(worldOf(petSeal, new V3(0, 0.2, 0.4))); });
    await page.mouse.move(h.x, h.y); await page.mouse.down(); for(let i = 0; i < 40; i++){ await page.mouse.move(h.x + Math.sin(i)*30, h.y + (i % 3)*6); await page.waitForTimeout(25); } await page.mouse.up(); await page.waitForTimeout(500);
    ok(await page.evaluate(x => save.pet.xp > x, x0), 'погладили — 💗');
    // остальное открывается на месте, камера не улетает
    for(const [i, n] of [[2, 'искупать'], [3, 'уложить']]){ await S.reload(); await S.corner(); await S.tap(`#petBar button:nth-child(${i})`); ok(await S.until(() => !mgRoot.hidden) && await cam() < 4, `${n}: открылось прямо в уголке`); }
    await S.reload(); await S.corner(); await S.tap('#petBar button:nth-child(5)'); await page.waitForTimeout(900); ok(await page.evaluate(() => !!document.querySelector('.mg-panel, .wardrobe:not([hidden])')) && await cam() < 4, 'нарядить: открылось');
    await S.reload(); await S.corner(); await S.tap('#petBar button:nth-child(4)'); ok(await S.until(() => !!document.querySelector('.fun-pick')), 'поиграть: список игр на месте');
    await S.reload(); await S.corner(); await page.evaluate(() => { funPre = 'ball'; petDo('fun'); }); ok(await S.until(() => !mgRoot.hidden) && await page.evaluate(() => petBall.position.distanceTo(PET_POS) < 6) && await cam() < 4, 'мяч: играем у домика');
  },
  async go({ page, ok, S, shot }){
    await S.corner(); await page.evaluate(() => { window.__fl = 0; const f = flash; flash = () => { window.__fl++; f(); }; });
    const xp = await page.evaluate(() => save.pet.xp);
    const c0 = await page.evaluate(() => camera.position.toArray());
    await S.tap('#btnGoIsle'); ok(await S.isle(), '«Гулять» — и сразу на острове'); const c1 = await page.evaluate(() => camera.position.toArray());
    ok(await page.evaluate(() => window.__fl) === 0 && Math.hypot(...c0.map((v, i) => v - c1[i])) < 6, 'без вспышки: камера плавно отъезжает');
    ok(await page.evaluate(() => petSeal.root.position.distanceTo(PET_SPOT) < 0.6), 'с того же места'); await page.waitForTimeout(1200);
    ok(await page.evaluate(() => ISL.go.hidden), 'сразу «Домой» не зовёт'); ok(await page.evaluate(() => islRoot.userData.pl.rescue.lbl.visible), 'подписи мест появились');
    await page.evaluate(() => ISL.R.key.set(-0.5, 0, -1)); await page.waitForTimeout(1500); await page.evaluate(() => ISL.R.key.set(0, 0, 0)); await page.waitForTimeout(300);
    await S.at('pet'); await page.waitForFunction(() => ISL.near && ISL.near.k === 'pet', null, { timeout: 5000 }); await page.waitForTimeout(500); await shot('home-near'); await S.tap('.isl-go button');
    ok(await S.until(() => !ISL && !busy && mgRoot.hidden, 6000) && await page.evaluate(() => window.__fl === 0 && petSeal.root.position.distanceTo(PET_SPOT) < 0.1), 'подошла к домику — «Домой»: без вспышки, на своё место');
    ok(await page.evaluate(x => save.pet.xp === x && save.pet.needs.fun < 0.9, xp), 'вышла и вернулась: 💗 не начислили'); await S.quiet(); await shot('after-home');
    ok(await page.evaluate(() => !Object.values(islRoot.userData.pl).some(o => o.lbl.visible)), 'дома подписи снова спрятаны');
    // издалека и надолго
    await S.tap('#btnGoIsle'); await S.isle(); await page.evaluate(() => { ISL.t = 60; ISL.R.pos.set(-14, 0, -4); }); await page.waitForTimeout(600); await S.tap('#btnRunHome');
    ok(await S.until(() => !ISL && !busy, 9000) && await page.evaluate(x => save.pet.xp > x && window.__fl === 1, xp), 'издалека — со вспышкой, прогулка засчитана');
    // домик: и касанием по нему, и с острова; выход — туда, откуда вошла
    await page.waitForTimeout(600); await S.quiet(); const h = await page.evaluate(() => toScreen(PET_POS.clone().add(new V3(PET_HOUSE[0], 0.8, PET_HOUSE[1])))); await page.mouse.click(h.x, h.y);
    ok(await S.until(() => homeMode && !busy, 9000), 'касание по домику — внутрь'); await page.waitForTimeout(600); ok(await page.evaluate(() => !islRoot.visible && !scene.fog), 'в домике острова не видно');
    await S.tap('#btnHome'); await page.waitForTimeout(700); ok(await page.evaluate(() => !homeMode && islRoot.visible && scene.fog.far > 100), 'вышли — снова на берегу');
    await S.quiet(); await S.tap('#btnGoIsle'); await S.isle(); await page.waitForTimeout(500); await page.evaluate(() => { ISL.R.pos.set(0, 0, 10); }); await page.waitForTimeout(300); await S.at('home'); await page.waitForFunction(() => ISL.near && ISL.near.k === 'home', null, { timeout: 5000 }); await page.waitForTimeout(200); await S.tap('.isl-go button');
    ok(await S.until(() => homeMode && !busy, 9000), 'та же дверь на прогулке — в тот же домик'); await page.waitForTimeout(600); await S.tap('#btnHome'); ok(await S.isle(), '…и обратно на прогулку');
    await page.waitForTimeout(700); await S.tap('#btnRunHome'); await S.until(() => !ISL && !busy, 9000); await page.waitForTimeout(700); await S.quiet();
    // больница и обратно
    await S.tap('#btnPet'); await page.waitForTimeout(500); ok(await page.evaluate(() => !petMode && !islRoot.visible && camOff.length() < 0.1 && camera.position.length() < 30 && scene.fog.far === 58), 'больница: камера сразу на месте, туман прежний');
    await page.waitForTimeout(700); await S.tap('#btnPet'); await page.waitForTimeout(700); ok(await page.evaluate(() => petMode && islRoot.visible && camera.position.distanceTo(PET_POS) < 20), 'и обратно на берег');
  },
  async walk({ page, ok, S, shot }){
    await S.corner(); await page.evaluate(() => { funPre = 'walk'; petDo('fun'); }); await page.waitForTimeout(2600); await shot('walk');
    const r = await page.evaluate(() => ({ at: petSeal.root.position.distanceTo(WALK_EDGE), g: islTerrain(WALK_EDGE.x - ISL_POS.x, WALK_EDGE.z - ISL_POS.z), sea: WALK_FLOES.map(f => islTerrain(f.position.x - ISL_POS.x, f.position.z - ISL_POS.z)), vis: islRoot.visible, fl: WALK_FLOES[0].visible }));
    ok(r.at < 0.5 && Math.abs(r.g - 0.25) < 0.1, `малыш на северном берегу (${r.at.toFixed(2)}, ${r.g.toFixed(2)})`); ok(r.sea.every(h => h < -0.3), `все льдинки на воде (${r.sea.map(x => x.toFixed(1))})`); ok(r.vis && r.fl, 'остров и льдинки видны');
    const L = await page.evaluate(() => ({ a: toScreen(WALK_EDGE.clone()), f: toScreen(WALK_FLOES[0].position.clone().setY(0.25)), d: Math.hypot(WALK_FLOES[0].position.x - WALK_EDGE.x, WALK_FLOES[0].position.z - WALK_EDGE.z) }));
    const k = 1/1.7; await page.mouse.move(L.a.x, L.a.y); await page.mouse.down(); await page.mouse.move(L.a.x + (L.a.x - L.f.x)*k*0.8, L.a.y + (L.a.y - L.f.y)*k*0.8, { steps: 10 }); await page.mouse.up(); await page.waitForTimeout(2200);
    ok(await page.evaluate(() => petSeal.root.position.distanceTo(WALK_EDGE) > 1), 'прыгнул рогаткой'); await S.tap('#btnRunHome');
    ok(await S.until(() => !busy && mgRoot.hidden, 12000) && await page.evaluate(() => petSeal.root.position.distanceTo(PET_SPOT) < 0.1 && camOff.distanceTo(PET_POS) < 4 && !petSeal.swimming), 'домой — в свой уголок'); await page.waitForTimeout(200);
    ok(await page.evaluate(() => !WALK_FLOES[0].visible), 'льдинки спрятаны до следующей прогулки');
    // домой вплавь после всей прогулки
    await page.evaluate(() => { window.__sw = false; setBusy(true); walkPlace(petSeal, true); const at = WALK_FLOES[6].position.clone().setY(0.25); petSeal.root.position.copy(at); swimHome(petSeal, at).then(() => { window.__e = petSeal.root.position.distanceTo(WALK_EDGE); walkPlace(petSeal, false); setBusy(false); window.__sw = true; }); });
    ok(await S.until(() => window.__sw, 15000) && await page.evaluate(() => window.__e < 0.2 && petSeal.root.position.distanceTo(PET_SPOT) < 0.1), 'после всей прогулки — вплавь к берегу и в уголок');
  },
  async ping({ page, ok, S, shot }){
    await S.corner(); await S.quiet();
    ok(await page.evaluate(() => nbRoot.visible && ping.root.visible && ping.root.position.distanceTo(NB_SPOT) < 1.5), 'Пинг у своего домика');
    const h = await page.evaluate(() => { nbIdle = false; return toScreen(ping.root.position.clone().add(new V3(0, 0.5, 0))); }); await page.mouse.click(h.x, h.y); await page.waitForTimeout(500); ok(await page.evaluate(() => !$('#toast').hidden), 'касание по Пингу — отвечает');
    await S.until(() => !nbBusy, 6000); await S.quiet(); await S.tap('#btnGoIsle'); await S.isle(); await page.evaluate(() => ISL.R.pos.set(6, 0, 23)); await page.waitForTimeout(1500);
    const q = await page.evaluate(() => { const p = ISL.ping.s.root, v = toScreen(p.getWorldPosition(new V3())); return { d: p.getWorldPosition(new V3()).distanceTo(petSeal.root.position), on: v.x > 0 && v.x < innerWidth && v.y > 0 && v.y < innerHeight, one: !ping.root.visible, house: nbRoot.visible }; });
    ok(q.d < 7 && q.on && q.one && q.house, `на прогулке Пинг рядом и виден, он один, домик на месте (${JSON.stringify(q)})`); await shot('ping-walk');
    await page.evaluate(() => { save.nb.ping = { in: false, xp: 0, q: { d: '', id: '', ok: false, got: false } }; save.stats && 0; persist(); }); await S.tap('#btnRunHome'); await S.until(() => !ISL && !busy, 9000);
    await page.evaluate(() => { nbMoveIn(); }); await page.waitForTimeout(3400); await shot('ping-in');
    ok(await S.until(() => nbP().in && !busy, 15000) && await page.evaluate(() => Math.abs(nbRoot.children[0].scale.x - NB_HOUSE[2]) < 0.01 && ping.root.position.distanceTo(NB_SPOT) < 1.5 && Math.abs(ping.inner.rotation.x) < 0.01), 'переезд: домик вырос, Пинг на месте');
  },
  async old({ ok, mk, S0 }){
    // старое сохранение без новых полей
    const old = { version: 1, progress: 9, shifts: 3, shells: 77, fish: 5, owned: ['bow'], pet: { name: 'Кекс', f: false, coat: 'pink', stage: 2, xp: 170, born: 1, needs: { food: 0.5, bath: 0.5, sleep: 0.5, fun: 0.5 }, wear: { head: 'bow' } }, isl: { got: [0, 6, 13], n: 4 }, who: { name: 'Сабрина', g: 'f', asked: true } };
    const a = await mk(old, 'old'), S = S0(a); await S.corner();
    const r = await a.evaluate(() => [save.pet.name, save.pet.xp, save.shells, save.fish, save.isl.got.join(), save.owned.includes('bow'), save.pet.stage]);
    ok(JSON.stringify(r) === JSON.stringify(['Кекс', 170, 77, 5, '0,6,13', true, 2]), `старое сохранение цело (${r})`);
    ok(await a.evaluate(() => { const y = islStarY(ISL_STARS[6]); return y > 2.5 && islRoot.userData.stars.filter(s => s.sp.visible).length === ISL_STARS.length - 3; }), 'звёздочки те же, на холмике — на макушке');
    // новичок: знакомство и переезд
    const b = await mk({ version: 1, progress: 1, shifts: 1, who: { name: 'Сабрина', g: 'f', asked: true } }, 'new'), N = S0(b);
    await b.evaluate(() => { save.pet = sanitizePet({ name: 'Пух', f: false, coat: 'snow', born: 1, xp: 0, t: Date.now(), needs: { food: 0.5, bath: 0.5, sleep: 0.5, fun: 0.5 }, wear: {} }); petFix(); $('#intro').hidden = true; placePet(); petSeal.root.position.set(0, 0.25, 0); setBusy(true); petMoveIn().then(() => { setBusy(false); window.__in = true; }); });
    await b.waitForTimeout(4600); await b.screenshot({ path: path.join(OUT, 'check-movein.png') });
    ok(await N.until(() => window.__in, 9000) && await b.evaluate(() => petMode && petSeal.root.position.distanceTo(PET_SPOT) < 0.1 && islRoot.visible && !petSeal.swimming), 'новый малыш выплыл на берег к домику');
  },
  async duo({ page, ok, shot, S, mk }){
    const guest = await mk(SAVE({ who: { name: 'Папа', g: 'm', asked: true }, pet: { ...PET, name: 'Пух', f: false, coat: 'sky', stage: 2 } }), 'guest');
    await page.setViewportSize({ width: 360, height: 640 }); await guest.setViewportSize({ width: 360, height: 640 });
    for(const p of [page, guest]) await p.evaluate(() => { $('#btnIntroPet').click(); }); await page.waitForTimeout(1500);
    const wire = async (from, to, h) => { await from.exposeFunction('__relay', s => to.evaluate(m => { const f = net.on[m.t]; if(f) f(m); }, JSON.parse(s)).catch(() => {}));
      await from.evaluate(h => { net.conn = { open: true, send: m => window.__relay(JSON.stringify(m)) }; net.peer = { destroyed: false, disconnected: false, destroy(){}, reconnect(){} }; net.host = h; }, h); };
    await wire(page, guest, true); await wire(guest, page, false);
    await page.evaluate(() => { visitHost({ name: 'Пух', coat: 'sky', stage: 2, f: false, want: 'visitor' }); }); await guest.evaluate(() => { visitGuest({ name: 'Тюпа', coat: 'mint', stage: 1, f: true, want: 'visit' }); });
    await page.waitForTimeout(4500); await shot('duo-guest', guest);
    ok(await page.evaluate(() => V && V.landed && V.s.root.position.distanceTo(PET_SPOT) < 3), 'гость вышел из моря в уголок');
    ok(await guest.evaluate(() => islRoot.visible && V.pup.root.visible && V.me.root.position.distanceTo(PET_POS) < 3), 'гость видит остров, домик и малыша');
    const over = p => p.evaluate(() => { const h = mgHintEl.getBoundingClientRect(), ov = [...document.querySelectorAll('.vs-bar button, .idu-bar button')].filter(b => b.getClientRects().length).filter(b => { const r = b.getBoundingClientRect(); return mgHintEl.textContent && r.left < h.right && r.right > h.left && r.top < h.bottom && r.bottom > h.top; }); return ov.map(b => b.className).join('|'); });
    ok(await over(guest) === '', 'в уголке подсказка не закрывает кнопки гостя');
    await S.quiet(); await shot('duo-host');
    const chip = await page.evaluate(() => { if(!$('#btnGoIsle').getClientRects().length) return false; const a = $('#visitChip').getBoundingClientRect(), b = $('#btnGoIsle').getBoundingClientRect(); return a.top >= b.bottom || b.top >= a.bottom || a.right <= b.left; }); ok(chip, 'у хозяйки плашка гостя и «Гулять» не наезжают');
    await S.quiet(); await S.tap('#btnGoIsle'); ok(await S.isle() && await guest.waitForFunction(() => ISL && ISL.guest, null, { timeout: 15000 }).then(() => true).catch(() => false), 'вдвоём на остров');
    await guest.waitForTimeout(800); await guest.evaluate(() => mgHint('Очень длинная подсказка внизу экрана: проверяем, что она не закрывает кнопки справа')); await guest.waitForTimeout(400);
    const o = await over(guest); ok(o === '', `на острове подсказка не закрывает 💗 (${o})`); await shot('duo-hint', guest);
    await S.tap('#btnRunHome'); ok(await S.until(() => !ISL && !busy, 9000) && await guest.waitForFunction(() => !ISL && V && V.view, null, { timeout: 9000 }).then(() => true).catch(() => false), 'домой — и гость снова в уголке');
    await page.waitForTimeout(4500); await page.evaluate(() => vsEnd('me')); await page.waitForTimeout(3000); ok(await page.evaluate(() => !V && petMode && !busy), 'попрощались — уголок как был');
  }
};

(async () => {
  const pw = findPlaywright(), { srv, port } = await serve(), browser = await launch(pw); let failed = 0;
  for(const name of Object.keys(F).filter(n => !ONLY || ONLY.includes(n))){
    const t0 = Date.now(), res = [], ctxs = [], ok = (c, m) => { res.push(!!c); if(VERB || !c) console.log(`    ${c ? '·' : '✗'} ${m}`); };
    const ready = page => page.waitForFunction(() => typeof $ === 'function' && !$('#intro').hidden, null, { timeout: 30000 }).then(() => page.waitForTimeout(700)).then(() => page.evaluate(() => { btCheck = () => false; }));
    const mk = async (save, tag) => {
      const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, hasTouch: true }); ctxs.push(ctx);
      await ctx.addInitScript(s => { try{ if(!localStorage.getItem('sh.save')){ localStorage.setItem('sh.save', JSON.stringify(s)); localStorage.setItem('sh.lang', 'ru'); } }catch(e){} }, save);
      const page = await ctx.newPage(); page.on('pageerror', e => ok(false, `${tag}: ошибка на странице: ${e.stack.split('\n').slice(0, 3).join(' | ')}`));
      await page.goto(`http://127.0.0.1:${port}/?test=1`, { waitUntil: 'domcontentloaded' }); await ready(page); return page;
    };
    const S0 = page => { const S = {
      box: q => page.evaluate(q => { const e = [...document.querySelectorAll(q)].find(x => x.getClientRects().length); if(!e) return null; const r = e.getBoundingClientRect(), x = r.x + r.width/2, y = r.y + r.height/2, t = document.elementFromPoint(x, y); return { x, y, h: r.height, free: !!t && (t === e || e.contains(t)), by: t && (t.id || t.className) }; }, q),
      async tap(q){ await page.waitForSelector(q, { state: 'visible', timeout: 6000 }); const b = await S.box(q); if(!b.free) ok(false, `кнопка ${q} закрыта: ${b.by}`); await page.mouse.click(b.x, b.y); },
      until: (fn, t = 8000) => page.waitForFunction(fn, null, { timeout: t }).then(() => true).catch(() => false),
      isle: () => S.until(() => !!ISL),
      quiet: () => page.evaluate(() => { $('#toast').hidden = true; }),
      corner: async () => { await page.evaluate(() => { $('#btnIntroPet').click(); }); await S.until(() => petMode && !busy); await page.waitForTimeout(800); await S.quiet(); },
      reload: async () => { await page.reload(); await ready(page); },
      at: k => page.evaluate(k => { const o = islRoot.userData.pl[k]; ISL.R.pos.set(o.pos.x + 0.4, 0.25, o.pos.z + 0.3); ISL.R.vel.set(0, 0, 0); ISL.near = null; }, k)
    }; return S; };
    try{ const page = name === 'old' ? null : await mk(SAVE(), name); await F[name]({ page, ok, mk, S0, S: page && S0(page), shot: (n, p = page) => p.screenshot({ path: path.join(OUT, `check-${n}.png`) }) }); }
    catch(e){ ok(false, 'сценарий упал: ' + e.stack.split('\n').slice(0, 4).join(' | ')); }
    const bad = res.filter(r => !r).length; failed += bad; console.log(`${bad ? '✗' : '✓'} ${name} (${res.length - bad}/${res.length}), ${((Date.now() - t0)/1000).toFixed(0)} с`);
    for(const c of ctxs) await c.close();
  }
  await browser.close(); srv.close(); console.log(failed ? `\nне сошлось проверок: ${failed}` : '\nВсё сошлось ✓'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
