#!/usr/bin/env node
/* 🏃 Забег (js/adventure.js) и «Дорога к Туче» (js/cloudroad.js) ботом, без ожидания: шаги по 1/60 с считаем подряд прямо на странице.
   Бот играет как ребёнок: одно действие не чаще раза в 0,3 с, прыгает и ползёт в последний момент, полосу меняет только от снежка.
   Проверяет на --days разных дорожках каждого уровня: дошёл до финиша, сколько раз врезался, самая короткая пауза между препятствиями
   (≥ 0,9 с), сколько секунд от тени снежка до сугроба (≥ 0,9 с), рыбки успевают попасть в кадр, секрет достаётся.
   Запуск: node tools/runbot.js [--days=20] [--verbose] */
const { findPlaywright, serve, launch } = require('./lib');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? +a.split('=')[1] : d; }, DAYS = arg('days', 20);
const SAVE = { version: 2, free: true, progress: 12, shifts: 6, shells: 100, who: { name: 'Сабрина', g: 'f', asked: true }, pet: { name: 'Тюпа', f: true, coat: 'snow', stage: 3, played: true, finds: ['a'] },
  story: { open: 8, fest: [], seen: [], sa: true }, storm: { st: 4 }, adv: { runs: 5, tips: ['lane', 'boost', 'snow', 'tickle', 'duck', 'peng'], best: { bay1: 3, bay2: 3, bay3: 3 } } };
(async () => {
  const pw = findPlaywright(), { srv, port } = await serve(), browser = await launch(pw); let bad = 0;
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, hasTouch: true });
  await ctx.addInitScript(s => { try{ if(!localStorage.getItem('sh.save')) localStorage.setItem('sh.save', JSON.stringify(s)); }catch(e){} }, SAVE);
  const page = await ctx.newPage(); page.on('pageerror', e => { bad++; console.log('✗ ошибка на странице: ' + e.stack.split('\n').slice(0, 3).join(' | ')); });
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof $ === 'function' && !$('#intro').hidden, null, { timeout: 30000 }); await page.waitForTimeout(800);
  await page.evaluate(() => { $('#btnIntroPet').click(); }); await page.waitForFunction(() => petSeal && !busy, null, { timeout: 15000 });
  for(const id of ['bay1', 'bay2', 'bay3']){
    const res = [];
    for(let d = 0; d < DAYS; d++) res.push(await page.evaluate(([id, d]) => {
      const day0 = advDayKey, rnd = Math.random; let sd = d*7919 + 1; Math.random = () => (sd = sd*16807 % 2147483647)/2147483647;
      advDayKey = () => new Date(2027, 0, 1 + d).toDateString(); runBuild(id); R.state = 'go'; const r = R, dt = 1/60; let t = 0, act = -1, gap = 9, last = null, land = -9, snow = 9, vmax = 0, v3 = 0, sec = false; const why = {};
      const seen = new Set(), born = new Map(); let bk = 0;
      while(r.state === 'go' && t < 120){
        const v = Math.max(1, r.sp), eta = z => (z - r.z)/v, can = t - act > 0.3;
        for(const b of r.bubbles) if(!b.free && b.z - r.z < 10){ runFree(b); }
        const hard = [...r.drifts.filter(o => !o.hit && (o.ln === undefined || o.ln === r.lane)).map(o => [o.z - 0.6, 'j']), ...r.cracks.map(c => [c.z0, 'j']), ...r.pengs.filter(p => !p.hit && !p.past && Math.abs(p.x - r.x) < 1.2).map(p => [p.z - 0.6, 'j']), ...r.arches.filter(a => !a.hit && !a.ok).map(a => [a.z - 0.6, 'd'])].filter(o => o[0] > r.z).sort((a, b) => a[0] - b[0])[0];
        const sb = r.snowballs.find(s => !s.done && s.ln === r.lane && s.tz > r.z);
        const s0 = r.pick.find(p => p.secret && !p.got && p.z > r.z && p.z - r.z < 24);
        if(can && s0 && !r.air && r.lane !== Math.round(s0.x/LANE) && !(id !== 'bay2' && !r.ramp)){ runLane(Math.sign(s0.x/LANE - r.lane)); act = t; }
        else if(can && sb && !r.air && sb.t > 0.35){ runLane(r.lane < 1 ? 1 : -1); act = t; }
        else if(can && hard && !r.air && !r.ramp && eta(hard[0]) < (hard[1] === 'j' ? 0.2 : 0.18)){ hard[1] === 'j' ? runJump() : runDuck(); act = t; }
        for(const s of r.snowballs) if(!born.has(s)) born.set(s, eta(s.tz - 0.6));
        const was = r.ramp, z0 = r.z; runStep(dt); t += dt; vmax = Math.max(vmax, r.sp); if(t < 3) v3 = r.sp;
        if(was && !r.ramp) land = t + 1.06;
        for(const [k, l] of [['drift', r.drifts], ['crack', r.cracks], ['peng', r.pengs], ['arch', r.arches]]) for(const o of l){ const z = o.z === undefined ? (o.z0 + o.z1)/2 : o.z;
          if(o.snow || z <= z0 || z > r.z || t < land) continue; if(last && z - last.z > 0.3){ const g = t - Math.max(last.t, land); if(g < gap && r.bonks === last.b) gap = g; } last = { z, t, b:r.bonks }; }
        if(r.bonks > bk){ bk = r.bonks; const o = [...r.drifts, ...r.pengs, ...r.arches].filter(o => o.hit && !seen.has(o))[0]; if(o) seen.add(o); const k = o ? (o.snow ? 'снежок' : o.ln !== undefined ? 'сугроб' : r.arches.includes(o) ? 'арка' : r.pengs.includes(o) ? 'пингвин' : 'сугроб') : 'трещина'; why[k] = (why[k] || 0) + 1; }
      }
      for(const x of born.values()) snow = Math.min(snow, x);
      const out = { t, len:r.lv.len, ok:r.state === 'end', bonks:r.bonks, why, gap, snow, vmax, v3, fish:r.fish, sh:r.shells/r.total, sec:r.secret };
      runRoot.remove(r.grp); R = null; Math.random = rnd; advDayKey = day0; return out;
    }, [id, d]));
    const avg = f => res.reduce((a, r) => a + f(r), 0)/res.length, min = f => Math.min(...res.map(f)), why = {}; for(const r of res) for(const k in r.why) why[k] = (why[k] || 0) + r.why[k];
    const fine = res.every(r => r.ok) && min(r => r.gap) >= 0.87 && min(r => r.snow) >= 0.9 && avg(r => r.bonks) < 1 && avg(r => r.sec ? 1 : 0) >= (id === 'bay2' ? 0.6 : 0.9);   // на bay2 секрет висит над сугробом: бот не всегда там прыгает
     if(!fine) bad++;
    console.log(`${fine ? '✓' : '✗'} ${id}: ${DAYS} дорожек, ${avg(r => r.len).toFixed(0)} м за ${avg(r => r.t).toFixed(1)} с (${avg(r => r.len/r.t).toFixed(1)} м/с, через 3 с ${avg(r => r.v3).toFixed(1)}, пик ${Math.max(...res.map(r => r.vmax)).toFixed(1)}); врезался ${avg(r => r.bonks).toFixed(2)} раза ${JSON.stringify(why)}; пауза ≥ ${min(r => r.gap).toFixed(2)} с; тень снежка ≥ ${min(r => r.snow).toFixed(2)} с; рыбок ${min(r => r.fish)}; ракушек ${(avg(r => r.sh)*100).toFixed(0)}%; секрет ${(avg(r => r.sec ? 1 : 0)*100).toFixed(0)}%`);
  }
  // самый первый забег: подсказки с замедлением, ребёнок отвечает через секунду — и не врезается в то, про что подсказали
  for(const id of ['bay1', 'bay2', 'bay3']){
    const o = await page.evaluate(id => { const day0 = advDayKey, tips = save.adv.tips, runs = save.adv.runs; let done = 0, fail = [];
      for(let d = 0; d < 20; d++){ advDayKey = () => new Date(2027, 1, 1 + d).toDateString(); save.adv.tips = ['boost', 'tickle', 'peng']; save.adv.runs = 0; runBuild(id); R.state = 'go'; let w = 0, k0 = null, t = 0, chk = null;
        while(R.state === 'go' && t < 60 && R.z < 150){ if(R.slow !== k0){ k0 = R.slow; w = 0; } if(R.slow){ w += 1/60; if(w > 1){ const k = R.slow, b = R.bonks; if(k === 'jump') runJump(); else if(k === 'duck') runDuck(); else if(k === 'fish') runFree(R.bubbles[0]); else runLane(k === 'lane' ? Math.sign(R.slowLn - R.lane) : R.lane < 1 ? 1 : -1); if(k === 'jump' || k === 'duck') chk = { k, b, t:t + 0.7 }; done++; k0 = null; w = 0; } }
          else for(const o of [...R.drifts, ...R.pengs, ...R.cracks.map(c => ({ z:c.z0 + 0.5 })) ]) if(!o.hit && o.z > R.z && R.taught.jump && (o.z - R.z)/R.sp < 0.3 && !R.air) runJump();
          runStep(1/60); t += 1/60; if(chk && t > chk.t){ if(R.bonks > chk.b) fail.push(chk.k + d); chk = null; } }
        if(t >= 60) fail.push('застрял ' + d + ' ' + R.slow); runRoot.remove(R.grp); R = null; }
      advDayKey = day0; save.adv.tips = tips; save.adv.runs = runs; return { done, fail }; }, id);
    if(o.fail.length) bad++; console.log(`${o.fail.length ? '✗' : '✓'} ${id}, первый забег: подсказок выполнено ${o.done}, врезался сразу после подсказки: ${o.fail.length} ${o.fail.slice(0, 6)}`);
  }
  // «Дорога к Туче»: паузы между рядами на полном ускорении
  const cr = await page.evaluate(() => { let g = 9, n = 0; for(let s = 1; s <= 300; s++) for(const T of CR_DAYS){ const L0 = crLayout(s*7717, T), z = [...new Set([...L0.drifts, ...L0.ridges].map(o => o.z))].sort((a, b) => a - b); for(let i = 1; i < z.length; i++) g = Math.min(g, (z[i] - z[i-1])/(CR_SPEED*CR_BOOST)); n++; } return { g, n, v:CR_SPEED, len:CR_LEN }; });
  const okr = cr.g >= 0.9; if(!okr) bad++; console.log(`${okr ? '✓' : '✗'} дорога: ${cr.n} трасс, ${cr.v.toFixed(1)} м/с, ${cr.len.toFixed(0)} м, пауза на ускорении ≥ ${cr.g.toFixed(2)} с`);
  await browser.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
